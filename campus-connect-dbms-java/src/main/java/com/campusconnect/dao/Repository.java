package com.campusconnect.dao;

import java.util.List;
import java.util.Optional;

/**
 * Generic CRUD repository interface demonstrating Interfaces, Generics, and Polymorphism.
 *
 * @param <T>  the domain entity type
 * @param <ID> the primary key type
 */
public interface Repository<T, ID> {

    Optional<T> findById(ID id);

    List<T> findAll();

    T save(T entity);

    boolean update(T entity);

    boolean deleteById(ID id);
}
